package com.linksaver;

import com.google.gson.Gson;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import com.mongodb.client.model.Filters;
import org.bson.Document;
import org.bson.types.ObjectId;

import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.PrintWriter;
import java.util.ArrayList;
import java.util.List;

@WebServlet("/links/*")
public class LinkServlet extends HttpServlet {

    private static final String MONGO_URI = "mongodb://localhost:27017";
    private static final String DATABASE_NAME = "link-saver";
    private static final String COLLECTION_NAME = "links";

    private MongoClient mongoClient;
    private MongoDatabase database;
    private MongoCollection<Document> collection;
    private Gson gson = new Gson();

    @Override
    public void init() throws ServletException {
        mongoClient = MongoClients.create(MONGO_URI);
        database = mongoClient.getDatabase(DATABASE_NAME);
        collection = database.getCollection(COLLECTION_NAME);
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        setupCORS(resp);
        List<Document> links = collection.find().into(new ArrayList<>());
        
        // Convert MongoDB documents to a list of simple maps/objects for JSON
        List<LinkData> linkList = new ArrayList<>();
        for (Document doc : links) {
            LinkData ld = new LinkData();
            ld._id = doc.getObjectId("_id").toHexString();
            ld.title = doc.getString("title");
            ld.url = doc.getString("url");
            ld.source = doc.getString("source");
            linkList.add(ld);
        }

        resp.setContentType("application/json");
        PrintWriter out = resp.getWriter();
        out.print(gson.toJson(linkList));
        out.flush();
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        setupCORS(resp);
        BufferedReader reader = req.getReader();
        LinkData ld = gson.fromJson(reader, LinkData.class);

        if (ld.title == null || ld.url == null) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            resp.getWriter().print("{\"message\": \"Title and URL are required\"}");
            return;
        }

        // Check for duplicates
        if (collection.find(Filters.eq("url", ld.url)).first() != null) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            resp.getWriter().print("{\"message\": \"This link is already saved\"}");
            return;
        }

        Document doc = new Document("title", ld.title)
                .append("url", ld.url)
                .append("source", ld.source != null ? ld.source : "manual");
        
        collection.insertOne(doc);
        
        resp.setStatus(HttpServletResponse.SC_CREATED);
        resp.setContentType("application/json");
        ld._id = doc.getObjectId("_id").toHexString();
        resp.getWriter().print(gson.toJson(ld));
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        setupCORS(resp);
        String pathInfo = req.getPathInfo(); // Expected /links/:id
        if (pathInfo == null || pathInfo.equals("/")) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            return;
        }

        String id = pathInfo.substring(1);
        try {
            collection.deleteOne(Filters.eq("_id", new ObjectId(id)));
            resp.getWriter().print("{\"message\": \"Link deleted successfully\"}");
        } catch (Exception e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
        }
    }

    @Override
    protected void doOptions(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        setupCORS(resp);
        resp.setStatus(HttpServletResponse.SC_OK);
    }

    private void setupCORS(HttpServletResponse resp) {
        resp.setHeader("Access-Control-Allow-Origin", "*");
        resp.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
        resp.setHeader("Access-Control-Allow-Headers", "Content-Type");
    }

    @Override
    public void destroy() {
        if (mongoClient != null) {
            mongoClient.close();
        }
    }

    // Inner class for JSON mapping
    private static class LinkData {
        String _id;
        String title;
        String url;
        String source;
    }
}
